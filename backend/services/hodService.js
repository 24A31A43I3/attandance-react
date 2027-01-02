const Section = require('../models/Section');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const Holiday = require('../models/Holiday');
const AuditLog = require('../models/AuditLog');
const { ATTENDANCE_STATUS, DEFAULT_SESSION, ROLES, SECTION_CODES, YEARS } = require('../config/constants');
const env = require('../config/env');
const { getTodayIST } = require('../utils/dateUtils');
const { sortSectionStudents } = require('../utils/rollNumberUtils');
const { finalizeUnsubmittedWorkingDays } = require('./autoAbsentService');
const AppError = require('../utils/AppError');

/**
 * Computes real-time department-wide, year-wise, and section-wise statistics from MongoDB.
 */
async function getDepartmentOverview({ date, year, sectionCode, session = DEFAULT_SESSION }) {
  const targetDate = date || getTodayIST();
  const targetSession = String(session || DEFAULT_SESSION).trim().toUpperCase();
  await finalizeUnsubmittedWorkingDays({
    targetDate,
    session: targetSession,
    autoDeclareHoliday: true,
  });

  const sectionFilter = { isActive: true };
  if (year) sectionFilter.year = String(year).trim().toUpperCase();
  if (sectionCode) sectionFilter.code = String(sectionCode).trim().toUpperCase();

  const [allSections, studentCountsAgg, attendanceAgg, submissionMetaAgg] = await Promise.all([
    Section.find(sectionFilter).sort({ year: 1, sectionName: 1 }).lean(),
    Student.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$sectionCode', totalStudents: { $sum: 1 } } },
    ]),
    Attendance.aggregate([
      { $match: { date: targetDate, session: targetSession } },
      {
        $group: {
          _id: { sectionCode: '$sectionCode', status: '$status' },
          count: { $sum: 1 },
        },
      },
    ]),
    Attendance.aggregate([
      { $match: { date: targetDate, session: targetSession } },
      {
        $group: {
          _id: '$sectionCode',
          submittedByName: { $first: '$submittedByName' },
          submittedByRole: { $first: '$submittedByRole' },
          submittedAt: { $first: '$submittedAt' },
          modifiedCount: {
            $sum: { $cond: [{ $eq: ['$isModifiedByTeacher', true] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const studentCountMap = new Map(studentCountsAgg.map((s) => [s._id, s.totalStudents]));
  const metaMap = new Map(submissionMetaAgg.map((m) => [m._id, m]));

  const attMap = new Map();
  for (const row of attendanceAgg) {
    const sec = row._id.sectionCode;
    if (!attMap.has(sec)) {
      attMap.set(sec, { PRESENT: 0, ABSENT: 0 });
    }
    attMap.get(sec)[row._id.status] = row.count;
  }

  let totalDepartmentStrength = 0;
  for (const [, count] of studentCountMap.entries()) {
    totalDepartmentStrength += count;
  }

  const sections = allSections.map((sec) => {
    const totalStudents = studentCountMap.get(sec.code) || 0;
    const counts = attMap.get(sec.code) || { PRESENT: 0, ABSENT: 0 };
    const markedCount = counts.PRESENT + counts.ABSENT;
    const isFinalized = markedCount > 0;
    const notMarkedCount = Math.max(totalStudents - markedCount, 0);
    const attendancePercentage =
      markedCount > 0 ? Number(((counts.PRESENT / markedCount) * 100).toFixed(2)) : 0;
    const meta = metaMap.get(sec.code) || null;

    return {
      code: sec.code,
      year: sec.year,
      sectionName: sec.sectionName,
      rollPrefix: sec.rollPrefix,
      classTeacher: sec.classTeacher || null,
      classTeacherName: sec.classTeacherName || null,
      totalStudents,
      presentCount: counts.PRESENT,
      absentCount: counts.ABSENT,
      notMarkedCount,
      markedCount,
      isFinalized,
      attendancePercentage,
      submittedByName: meta ? meta.submittedByName : null,
      submittedByRole: meta ? meta.submittedByRole : null,
      submittedAt: meta ? meta.submittedAt : null,
      teacherModifiedCount: meta ? meta.modifiedCount : 0,
    };
  });

  const filteredTotalStrength = sections.reduce((sum, s) => sum + s.totalStudents, 0);
  const totalPresent = sections.reduce((sum, s) => sum + s.presentCount, 0);
  const totalAbsent = sections.reduce((sum, s) => sum + s.absentCount, 0);
  const totalMarked = totalPresent + totalAbsent;
  const totalNotMarked = sections.reduce((sum, s) => sum + s.notMarkedCount, 0);
  const departmentAttendancePercentage =
    totalMarked > 0 ? Number(((totalPresent / totalMarked) * 100).toFixed(2)) : 0;

  // Year-wise comparison across II, III, IV
  const yearWise = Object.values(YEARS).map((yr) => {
    const yrSections = sections.filter((s) => s.year === yr);
    const yrTotal = yrSections.reduce((sum, s) => sum + s.totalStudents, 0);
    const yrPresent = yrSections.reduce((sum, s) => sum + s.presentCount, 0);
    const yrAbsent = yrSections.reduce((sum, s) => sum + s.absentCount, 0);
    const yrMarked = yrPresent + yrAbsent;
    const yrFinalizedSections = yrSections.filter((s) => s.isFinalized).length;

    return {
      year: yr,
      totalStudents: yrTotal,
      presentCount: yrPresent,
      absentCount: yrAbsent,
      markedCount: yrMarked,
      finalizedSections: yrFinalizedSections,
      totalSections: yrSections.length,
      attendancePercentage:
        yrMarked > 0 ? Number(((yrPresent / yrMarked) * 100).toFixed(2)) : 0,
    };
  });

  return {
    date: targetDate,
    session: targetSession,
    department: {
      totalDepartmentStrength,
      filteredStrength: filteredTotalStrength,
      presentCount: totalPresent,
      absentCount: totalAbsent,
      markedCount: totalMarked,
      notMarkedCount: totalNotMarked,
      attendancePercentage: departmentAttendancePercentage,
      finalizedSectionsCount: sections.filter((s) => s.isFinalized).length,
      totalSectionsCount: sections.length,
    },
    yearWise,
    sections,
  };
}

/**
 * Returns absent students' complete roll numbers, names, and date for a section.
 */
async function getSectionAbsentees({ sectionCode, date, session = DEFAULT_SESSION }) {
  const code = String(sectionCode || '').trim().toUpperCase();
  const targetDate = date || getTodayIST();
  const targetSession = String(session || DEFAULT_SESSION).trim().toUpperCase();

  const section = await Section.findOne({ code, isActive: true }).lean();
  if (!section) {
    throw new AppError(`Section ${code} not found.`, 404);
  }

  const [totalStudents, allDateRecords, rawAbsentees] = await Promise.all([
    Student.countDocuments({ sectionCode: code, isActive: true }),
    Attendance.countDocuments({ sectionCode: code, date: targetDate, session: targetSession }),
    Attendance.find({
      sectionCode: code,
      date: targetDate,
      session: targetSession,
      status: ATTENDANCE_STATUS.ABSENT,
    })
      .populate('student', 'name suffix')
      .sort({ rollNumber: 1 })
      .lean(),
  ]);
  const absentees = sortSectionStudents(rawAbsentees, section.rollPrefix);

  const isFinalized = allDateRecords > 0;

  return {
    sectionCode: code,
    year: section.year,
    date: targetDate,
    session: targetSession,
    isFinalized,
    totalStudents,
    absentCount: absentees.length,
    presentCount: isFinalized ? allDateRecords - absentees.length : 0,
    absentees: absentees.map((rec) => ({
      rollNumber: rec.rollNumber,
      suffix: rec.student ? rec.student.suffix : rec.rollNumber.slice(-2),
      name: rec.student ? rec.student.name || '' : '',
      date: rec.date,
      status: rec.status,
      submittedByRole: rec.submittedByRole,
      isModifiedByTeacher: rec.isModifiedByTeacher,
      correctionReason: rec.correctionReason,
    })),
  };
}

/**
 * Returns daily attendance summary across a date range with optional year/section filters.
 */
async function getDailyReport({ startDate, endDate, year, sectionCode, session = DEFAULT_SESSION }) {
  const today = getTodayIST();
  const start = startDate || today;
  const end = endDate || today;
  const targetSession = String(session || DEFAULT_SESSION).trim().toUpperCase();

  const match = {
    date: { $gte: start, $lte: end },
    session: targetSession,
  };
  if (year) match.year = String(year).trim().toUpperCase();
  if (sectionCode) match.sectionCode = String(sectionCode).trim().toUpperCase();

  const rows = await Attendance.aggregate([
    { $match: match },
    {
      $group: {
        _id: { date: '$date', sectionCode: '$sectionCode', year: '$year' },
        totalMarked: { $sum: 1 },
        presentCount: {
          $sum: { $cond: [{ $eq: ['$status', ATTENDANCE_STATUS.PRESENT] }, 1, 0] },
        },
        absentCount: {
          $sum: { $cond: [{ $eq: ['$status', ATTENDANCE_STATUS.ABSENT] }, 1, 0] },
        },
        teacherCorrections: {
          $sum: { $cond: [{ $eq: ['$isModifiedByTeacher', true] }, 1, 0] },
        },
      },
    },
    { $sort: { '_id.date': -1, '_id.sectionCode': 1 } },
  ]);

  return {
    startDate: start,
    endDate: end,
    session: targetSession,
    records: rows.map((r) => ({
      date: r._id.date,
      sectionCode: r._id.sectionCode,
      year: r._id.year,
      totalMarked: r.totalMarked,
      presentCount: r.presentCount,
      absentCount: r.absentCount,
      teacherCorrections: r.teacherCorrections,
      attendancePercentage:
        r.totalMarked > 0 ? Number(((r.presentCount / r.totalMarked) * 100).toFixed(2)) : 0,
    })),
  };
}

/**
 * Returns all attendance records for a date with optional year, sectionCode, status, and search filters.
 */
async function getDayAttendanceRecords({
  date,
  year,
  sectionCode,
  status,
  search,
  session = DEFAULT_SESSION,
}) {
  const targetDate = date || getTodayIST();
  const targetSession = String(session || DEFAULT_SESSION).trim().toUpperCase();
  await finalizeUnsubmittedWorkingDays({
    targetDate,
    session: targetSession,
    autoDeclareHoliday: true,
  });

  const match = {
    date: targetDate,
    session: targetSession,
  };
  if (year) match.year = String(year).trim().toUpperCase();
  if (sectionCode) match.sectionCode = String(sectionCode).trim().toUpperCase();
  if (status && (status === ATTENDANCE_STATUS.PRESENT || status === ATTENDANCE_STATUS.ABSENT)) {
    match.status = status;
  }
  if (search) {
    const escaped = String(search)
      .trim()
      .slice(0, 50)
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    match.rollNumber = { $regex: escaped, $options: 'i' };
  }

  const rawRecords = await Attendance.find(match)
    .populate('student', 'name suffix')
    .sort({ sectionCode: 1, rollNumber: 1 })
    .lean();
  const records = sortSectionStudents(rawRecords);

  const presentCount = records.filter((r) => r.status === ATTENDANCE_STATUS.PRESENT).length;
  const absentCount = records.filter((r) => r.status === ATTENDANCE_STATUS.ABSENT).length;

  return {
    date: targetDate,
    session: targetSession,
    totalCount: records.length,
    presentCount,
    absentCount,
    records: records.map((rec) => ({
      rollNumber: rec.rollNumber,
      suffix: rec.student ? rec.student.suffix : rec.rollNumber.slice(-2),
      name: rec.student ? rec.student.name || '' : '',
      sectionCode: rec.sectionCode,
      year: rec.year,
      date: rec.date,
      status: rec.status,
      submittedByName: rec.submittedByName,
      submittedByRole: rec.submittedByRole,
      isModifiedByTeacher: rec.isModifiedByTeacher,
      correctionReason: rec.correctionReason,
    })),
  };
}

async function listDepartmentStaff() {
  const [users, sections] = await Promise.all([
    User.find({
      role: { $in: [ROLES.TEACHER, ROLES.CR, ROLES.GR] },
    })
      .select('name username email role assignedSection isActive lastLoginAt createdAt')
      .lean(),
    Section.find({ isActive: true }).select('code classTeacher').lean(),
  ]);

  const sectionOrder = (code) => {
    const idx = SECTION_CODES.indexOf(code);
    return idx === -1 ? 999 : idx;
  };

  const teacherSectionsMap = new Map();
  for (const sec of sections) {
    if (!sec.classTeacher) continue;
    const tid = sec.classTeacher.toString();
    if (!teacherSectionsMap.has(tid)) teacherSectionsMap.set(tid, []);
    teacherSectionsMap.get(tid).push(sec.code);
  }
  for (const list of teacherSectionsMap.values()) {
    list.sort((a, b) => sectionOrder(a) - sectionOrder(b));
  }

  const enriched = users.map((u) => {
    if (u.role === ROLES.TEACHER) {
      const allottedSections = teacherSectionsMap.get(u._id.toString()) || [];
      return {
        ...u,
        allottedSections,
        displaySection: allottedSections.length > 0 ? allottedSections.join(', ') : 'Not Allotted',
      };
    }
    return {
      ...u,
      allottedSections: u.assignedSection ? [u.assignedSection] : [],
      displaySection: u.assignedSection || '-',
    };
  });

  enriched.sort((a, b) => {
    const aIsTeacher = a.role === ROLES.TEACHER ? 0 : 1;
    const bIsTeacher = b.role === ROLES.TEACHER ? 0 : 1;
    if (aIsTeacher !== bIsTeacher) return aIsTeacher - bIsTeacher;

    const aSec = a.allottedSections[0] ? sectionOrder(a.allottedSections[0]) : 999;
    const bSec = b.allottedSections[0] ? sectionOrder(b.allottedSections[0]) : 999;
    if (aSec !== bSec) return aSec - bSec;

    if (a.role !== b.role) return a.role.localeCompare(b.role);
    return String(a.name || '').localeCompare(String(b.name || ''));
  });

  return enriched;
}

async function createTeacherAccount({ name, username, email, password }) {
  const user = await User.create({
    name,
    username,
    email,
    password,
    role: ROLES.TEACHER,
    assignedSection: null,
  });
  return user.toSafeJSON();
}

async function assignRepByRollNumber({ rollNumber, role, password, name }) {
  const normalizedRole = String(role || '').trim().toUpperCase();
  if (normalizedRole !== ROLES.CR && normalizedRole !== ROLES.GR) {
    throw new AppError('Role must be CR or GR.', 400);
  }

  const normalizedRoll = String(rollNumber || '').trim().toUpperCase();
  const student = await Student.findOne({ rollNumber: normalizedRoll, isActive: true }).lean();
  if (!student) {
    throw new AppError(`Student with roll number ${normalizedRoll} not found.`, 404);
  }

  const username = normalizedRoll.toLowerCase();
  const displayName =
    (name && String(name).trim()) ||
    student.name ||
    `${student.sectionCode} ${normalizedRole} (${normalizedRoll})`;
  const email = `${username}@pragati.ac.in`;

  let user = await User.findOne({ username });
  if (user) {
    user.name = displayName;
    user.email = email;
    user.role = normalizedRole;
    user.assignedSection = student.sectionCode;
    user.isActive = true;
    if (password) {
      user.password = password;
    }
    await user.save();
  } else {
    if (!password || String(password).length < 8) {
      throw new AppError('Password must be at least 8 characters.', 400);
    }
    user = await User.create({
      name: displayName,
      username,
      email,
      password,
      role: normalizedRole,
      assignedSection: student.sectionCode,
    });
  }

  return {
    user: user.toSafeJSON(),
    student: {
      rollNumber: student.rollNumber,
      sectionCode: student.sectionCode,
    },
  };
}

async function toggleStaffStatus(userId, isActive) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  if (![ROLES.TEACHER, ROLES.CR, ROLES.GR].includes(user.role)) {
    throw new AppError('HOD can only manage Teacher, CR, and GR accounts.', 403);
  }
  user.isActive = Boolean(isActive);
  await user.save({ validateBeforeSave: false });
  return user.toSafeJSON();
}

async function allotSectionClassTeacher({ sectionCode, teacherId }) {
  const code = String(sectionCode || '').trim().toUpperCase();
  const section = await Section.findOne({ code, isActive: true });
  if (!section) {
    throw new AppError(`Section ${code} not found.`, 404);
  }

  if (!teacherId) {
    section.classTeacher = null;
    section.classTeacherName = null;
    await section.save();
    return section;
  }

  const teacher = await User.findById(teacherId);
  if (!teacher || teacher.role !== ROLES.TEACHER || !teacher.isActive) {
    throw new AppError('Selected user must be an active Teacher.', 400);
  }

  const existingAllotment = await Section.findOne({
    isActive: true,
    classTeacher: teacher._id,
    code: { $ne: code },
  }).lean();
  if (existingAllotment) {
    throw new AppError(
      `${teacher.name} is already allotted as Class Teacher to ${existingAllotment.code}. Unassign them first before allotting another section.`,
      409
    );
  }

  section.classTeacher = teacher._id;
  section.classTeacherName = teacher.name;
  await section.save();
  return section;
}

async function resetStudentPasswordToDefault(rollNumber) {
  const roll = String(rollNumber || '').trim().toUpperCase();
  if (!roll) {
    throw new AppError('Student roll number is required.', 400);
  }

  const student = await Student.findOne({ rollNumber: roll }).lean();
  if (!student) {
    throw new AppError(`Student ${roll} not found.`, 404);
  }

  let user = await User.findOne({
    username: roll.toLowerCase(),
    role: { $in: [ROLES.STUDENT, ROLES.CR, ROLES.GR] },
  });

  const defaultPwd = env.defaultStudentPassword;
  if (!defaultPwd) {
    throw new AppError(
      'DEFAULT_STUDENT_PASSWORD environment variable is not configured.',
      500
    );
  }
  if (!user) {
    user = await User.create({
      name: student.name || roll,
      username: roll.toLowerCase(),
      email: `${roll.toLowerCase()}@pragati.ac.in`,
      password: defaultPwd,
      role: ROLES.STUDENT,
      assignedSection: student.sectionCode,
      failedLoginAttempts: 0,
      isActive: true,
    });
  } else {
    user.password = defaultPwd;
    user.failedLoginAttempts = 0;
    await user.save();
  }

  return {
    rollNumber: student.rollNumber,
    name: student.name || student.rollNumber,
    sectionCode: student.sectionCode,
  };
}

async function updateStaffCredentials(userId, { name, email, username, newPassword }) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Staff account not found.', 404);
  }
  if (![ROLES.TEACHER, ROLES.CR, ROLES.GR].includes(user.role)) {
    throw new AppError('Only Teacher, CR, or GR accounts can be updated here.', 403);
  }

  const hasName = name !== undefined && String(name).trim() !== '';
  const hasEmail = email !== undefined && String(email).trim() !== '';
  const hasUsername = username !== undefined && String(username).trim() !== '';
  const hasPassword = newPassword !== undefined && String(newPassword) !== '';
  if (!hasName && !hasEmail && !hasUsername && !hasPassword) {
    throw new AppError('Provide name, email, username, or password to update.', 400);
  }

  let nameChanged = false;
  if (hasName) {
    const trimmedName = String(name).trim();
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      throw new AppError('Name must be between 2 and 100 characters.', 400);
    }
    if (trimmedName !== user.name) {
      user.name = trimmedName;
      nameChanged = true;
    }
  }

  if (hasEmail) {
    const normalizedEmail = String(email).trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    const dupEmail = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: user._id },
    }).lean();
    if (dupEmail) {
      throw new AppError(`Email "${normalizedEmail}" is already in use.`, 409);
    }
    user.email = normalizedEmail;
  }

  if (hasUsername) {
    const normalizedUsername = String(username).trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,40}$/.test(normalizedUsername)) {
      throw new AppError(
        'Username must be 3-40 characters and contain only lowercase letters, numbers, ., _, -.',
        400
      );
    }
    const duplicate = await User.findOne({
      username: normalizedUsername,
      _id: { $ne: user._id },
    }).lean();
    if (duplicate) {
      throw new AppError(`Username "${normalizedUsername}" is already in use.`, 409);
    }
    user.username = normalizedUsername;
  }

  if (hasPassword) {
    if (String(newPassword).length < 8) {
      throw new AppError('New password must be at least 8 characters.', 400);
    }
    user.password = String(newPassword);
    user.failedLoginAttempts = 0;
  }

  await user.save();

  if (nameChanged && user.role === ROLES.TEACHER) {
    await Section.updateMany(
      { classTeacher: user._id },
      { $set: { classTeacherName: user.name } }
    );
  }

  return user.toSafeJSON();
}

async function deleteStaffAccount(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Staff account not found.', 404);
  }
  if (![ROLES.TEACHER, ROLES.CR, ROLES.GR].includes(user.role)) {
    throw new AppError('Only Teacher, CR, or GR accounts can be deleted here.', 403);
  }

  if (user.role === ROLES.CR || user.role === ROLES.GR) {
    const defaultPwd = env.defaultStudentPassword;
    if (!defaultPwd) {
      throw new AppError(
        'DEFAULT_STUDENT_PASSWORD environment variable is not configured.',
        500
      );
    }
    const previousRole = user.role;
    user.role = ROLES.STUDENT;
    user.password = defaultPwd;
    user.failedLoginAttempts = 0;
    user.isActive = true;
    await user.save();
    return {
      id: user._id,
      name: user.name,
      username: user.username,
      role: ROLES.STUDENT,
      previousRole,
      revertedToStudent: true,
    };
  }

  await Section.updateMany(
    { classTeacher: user._id },
    { $set: { classTeacher: null, classTeacherName: null } }
  );
  await User.deleteOne({ _id: user._id });

  return {
    id: user._id,
    name: user.name,
    username: user.username,
    role: user.role,
    revertedToStudent: false,
  };
}

async function updateStaffPassword(userId, newPassword) {
  return updateStaffCredentials(userId, { newPassword });
}

/**
 * Computes student attendance shortage (< threshold %) and consecutive absence alerts.
 */
async function getShortageReport({
  threshold = 75,
  direction = 'below',
  year,
  sectionCode,
  search = '',
  minConsecutive = 0,
  session = DEFAULT_SESSION,
} = {}) {
  const numericThreshold = Math.min(100, Math.max(1, Number(threshold) || 75));
  const isAbove = String(direction || 'below').toLowerCase() === 'above';
  const numericMinConsec = Math.max(0, Number(minConsecutive) || 0);
  const targetSession = String(session || DEFAULT_SESSION).trim().toUpperCase();

  const stuFilter = { isActive: true };
  if (year) stuFilter.year = String(year).trim().toUpperCase();
  if (sectionCode) stuFilter.sectionCode = String(sectionCode).trim().toUpperCase();

  const students = await Student.find(stuFilter)
    .select('rollNumber name year sectionCode residenceType residenceNote')
    .lean();

  if (students.length === 0) {
    return {
      threshold: numericThreshold,
      minConsecutive: numericMinConsec,
      totalStudentsChecked: 0,
      totalFlagged: 0,
      below75Count: 0,
      below65Count: 0,
      consecutive3Count: 0,
      records: [],
    };
  }

  const rollSet = new Set(students.map((s) => s.rollNumber));
  const attMatch = {
    session: targetSession,
    status: { $in: [ATTENDANCE_STATUS.PRESENT, ATTENDANCE_STATUS.ABSENT] },
    rollNumber: { $in: Array.from(rollSet) },
  };

  const attDocs = await Attendance.find(attMatch)
    .select('rollNumber date status sectionCode')
    .sort({ date: 1 })
    .lean();

  // Group records by rollNumber
  const byRoll = new Map();
  for (const doc of attDocs) {
    if (!byRoll.has(doc.rollNumber)) byRoll.set(doc.rollNumber, []);
    byRoll.get(doc.rollNumber).push(doc);
  }

  let below75Count = 0;
  let below65Count = 0;
  let consecutive3Count = 0;

  const q = String(search || '').trim().toLowerCase();
  const rows = [];

  for (const s of students) {
    const recs = byRoll.get(s.rollNumber) || [];
    const workingDays = recs.length;
    if (workingDays === 0) continue;

    let presentDays = 0;
    let absentDays = 0;
    const absentDates = [];
    for (const r of recs) {
      if (r.status === ATTENDANCE_STATUS.PRESENT) {
        presentDays += 1;
      } else {
        absentDays += 1;
        absentDates.push(r.date);
      }
    }

    const percentage = Math.round((presentDays / workingDays) * 1000) / 10;

    // Trailing consecutive absences from most recent recorded date
    let consecutiveAbsentDays = 0;
    for (let i = recs.length - 1; i >= 0; i -= 1) {
      if (recs[i].status === ATTENDANCE_STATUS.ABSENT) {
        consecutiveAbsentDays += 1;
      } else {
        break;
      }
    }

    if (percentage < 75) below75Count += 1;
    if (percentage < 65) below65Count += 1;
    if (consecutiveAbsentDays >= 3) consecutive3Count += 1;

    const targetPct = numericThreshold;
    const daysNeeded =
      !isAbove && percentage < targetPct && targetPct < 100
        ? Math.max(0, Math.ceil((targetPct * workingDays - 100 * presentDays) / (100 - targetPct)))
        : 0;

    const matchesFilter =
      numericMinConsec > 0
        ? consecutiveAbsentDays >= numericMinConsec
        : isAbove
          ? percentage >= numericThreshold
          : percentage < numericThreshold;
    const matchesSearch =
      !q ||
      s.rollNumber.toLowerCase().includes(q) ||
      (s.name || '').toLowerCase().includes(q) ||
      (s.sectionCode || '').toLowerCase().includes(q);

    if (matchesFilter && matchesSearch) {
      rows.push({
        rollNumber: s.rollNumber,
        name: s.name || s.rollNumber,
        year: s.year,
        sectionCode: s.sectionCode,
        residenceType: s.residenceType || '',
        presentDays,
        absentDays,
        workingDays,
        percentage,
        daysNeeded,
        consecutiveAbsentDays,
        lastAbsentDates: absentDates.slice(-5).reverse(),
      });
    }
  }

  const orderedRows = sortSectionStudents(rows);

  return {
    threshold: numericThreshold,
    direction: isAbove ? 'above' : 'below',
    minConsecutive: numericMinConsec,
    totalStudentsChecked: students.length,
    totalFlagged: orderedRows.length,
    below75Count,
    below65Count,
    consecutive3Count,
    records: orderedRows,
  };
}

/**
 * Lightweight briefing counts for the HOD Morning Briefing Banner and sidebar badge.
 */
async function getHodBriefing({ date, session = DEFAULT_SESSION } = {}) {
  const targetDate = date || getTodayIST();
  const [overview, openComplaintsCount, shortage] = await Promise.all([
    getDepartmentOverview({ date: targetDate, session }),
    Complaint.countDocuments({ status: 'OPEN' }),
    getShortageReport({ threshold: 75, session }),
  ]);

  const sections = overview.sections || [];
  const totalSections = sections.length;
  const submittedSectionsCount = sections.filter((s) => s.isFinalized).length;
  const pendingSections = sections
    .filter((s) => !s.isFinalized)
    .map((s) => ({
      code: s.code,
      year: s.year,
      classTeacherName: s.classTeacherName || 'Unassigned',
    }));

  return {
    date: targetDate,
    totalSections,
    submittedSectionsCount,
    pendingSectionsCount: pendingSections.length,
    pendingSections,
    openComplaintsCount,
    below75Count: shortage.below75Count,
    below65Count: shortage.below65Count,
    consecutive3Count: shortage.consecutive3Count,
  };
}

async function exportDatabaseBackup() {
  const [sections, students, attendance, auditLogs, holidays, complaints, users] =
    await Promise.all([
      Section.find().lean(),
      Student.find().lean(),
      Attendance.find().lean(),
      AuditLog.find().lean(),
      Holiday.find().lean(),
      Complaint.find().lean(),
      User.find().select('-password').lean(),
    ]);

  return {
    exportedAt: new Date().toISOString(),
    todayIST: getTodayIST(),
    counts: {
      sections: sections.length,
      students: students.length,
      attendance: attendance.length,
      auditLogs: auditLogs.length,
      holidays: holidays.length,
      complaints: complaints.length,
      users: users.length,
    },
    data: {
      sections,
      students,
      attendance,
      auditLogs,
      holidays,
      complaints,
      users,
    },
  };
}

module.exports = {
  getDepartmentOverview,
  getSectionAbsentees,
  getDailyReport,
  getDayAttendanceRecords,
  listDepartmentStaff,
  createTeacherAccount,
  assignRepByRollNumber,
  toggleStaffStatus,
  allotSectionClassTeacher,
  resetStudentPasswordToDefault,
  updateStaffPassword,
  updateStaffCredentials,
  deleteStaffAccount,
  getShortageReport,
  getHodBriefing,
  exportDatabaseBackup,
};
