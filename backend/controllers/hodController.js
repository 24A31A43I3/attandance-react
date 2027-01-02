const ExcelJS = require('exceljs');
const hodService = require('../services/hodService');
const holidayService = require('../services/holidayService');
const reportService = require('../services/reportService');
const { getTodayIST, isValidDateString } = require('../utils/dateUtils');
const AppError = require('../utils/AppError');

function validateOptionalDate(dateStr, label = 'date') {
  if (dateStr && !isValidDateString(dateStr)) {
    throw new AppError(`Invalid ${label} format. Expected YYYY-MM-DD.`, 400);
  }
}

async function getOverview(req, res, next) {
  try {
    validateOptionalDate(req.query.date);
    const data = await hodService.getDepartmentOverview({
      date: req.query.date || getTodayIST(),
      year: req.query.year,
      sectionCode: req.query.sectionCode,
      session: req.query.session,
    });

    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function getSectionAbsentees(req, res, next) {
  try {
    validateOptionalDate(req.query.date);
    const data = await hodService.getSectionAbsentees({
      sectionCode: req.params.sectionCode,
      date: req.query.date || getTodayIST(),
      session: req.query.session,
    });

    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function getDailyReport(req, res, next) {
  try {
    validateOptionalDate(req.query.startDate, 'startDate');
    validateOptionalDate(req.query.endDate, 'endDate');

    const data = await hodService.getDailyReport({
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      year: req.query.year,
      sectionCode: req.query.sectionCode,
      session: req.query.session,
    });

    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function exportCSV(req, res, next) {
  try {
    validateOptionalDate(req.query.date);
    const date = req.query.date || getTodayIST();
    const csv = await reportService.generateCSVReport({
      date,
      year: req.query.year,
      sectionCode: req.query.sectionCode,
      session: req.query.session,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ai-dept-attendance-${date}.csv"`
    );
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

async function exportExcel(req, res, next) {
  try {
    validateOptionalDate(req.query.date);
    const date = req.query.date || getTodayIST();
    const buffer = await reportService.generateExcelReport({
      date,
      year: req.query.year,
      sectionCode: req.query.sectionCode,
      session: req.query.session,
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ai-dept-attendance-${date}.xlsx"`
    );
    res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
}

async function getDayAttendanceRecords(req, res, next) {
  try {
    validateOptionalDate(req.query.date);
    const data = await hodService.getDayAttendanceRecords({
      date: req.query.date || getTodayIST(),
      year: req.query.year,
      sectionCode: req.query.sectionCode,
      status: req.query.status ? String(req.query.status).toUpperCase() : undefined,
      search: req.query.search,
      session: req.query.session,
    });

    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function listStaff(_req, res, next) {
  try {
    const users = await hodService.listDepartmentStaff();
    res.status(200).json({ success: true, data: { users } });
  } catch (err) {
    next(err);
  }
}

async function createTeacher(req, res, next) {
  try {
    const user = await hodService.createTeacherAccount(req.body);
    res.status(201).json({
      success: true,
      message: `Teacher account "${user.username}" created successfully`,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

async function assignRepByRoll(req, res, next) {
  try {
    const result = await hodService.assignRepByRollNumber(req.body);
    res.status(201).json({
      success: true,
      message: `${result.user.role} access granted to ${result.student.rollNumber} (${result.student.sectionCode})`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function toggleStaffStatus(req, res, next) {
  try {
    const user = await hodService.toggleStaffStatus(req.params.id, req.body.isActive);
    res.status(200).json({
      success: true,
      message: 'Account status updated',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

async function allotClassTeacher(req, res, next) {
  try {
    const section = await hodService.allotSectionClassTeacher({
      sectionCode: req.params.sectionCode,
      teacherId: req.body.teacherId || null,
    });
    res.status(200).json({
      success: true,
      message: section.classTeacherName
        ? `Allotted ${section.classTeacherName} as Class Teacher for ${section.code}`
        : `Cleared Class Teacher allotment for ${section.code}`,
      data: { section },
    });
  } catch (err) {
    next(err);
  }
}

async function listHolidays(_req, res, next) {
  try {
    const holidays = await holidayService.listHolidays();
    res.status(200).json({ success: true, data: { holidays } });
  } catch (err) {
    next(err);
  }
}

async function upsertHoliday(req, res, next) {
  try {
    const holiday = await holidayService.upsertHoliday(req.body, req.user);
    res.status(200).json({
      success: true,
      message: `${holiday.date} marked as ${holiday.type === 'HOLIDAY' ? 'Holiday' : 'Working Day'}.`,
      data: { holiday },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteHoliday(req, res, next) {
  try {
    await holidayService.deleteHoliday(req.params.id);
    res.status(200).json({
      success: true,
      message: 'Holiday / working-day override removed.',
    });
  } catch (err) {
    next(err);
  }
}

async function resetStudentPassword(req, res, next) {
  try {
    const result = await hodService.resetStudentPasswordToDefault(req.params.rollNumber);
    res.status(200).json({
      success: true,
      message: `Password for ${result.rollNumber} (${result.name}) reset to default student password.`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function updateStaffPassword(req, res, next) {
  try {
    const user = await hodService.updateStaffPassword(req.params.id, req.body.newPassword);
    res.status(200).json({
      success: true,
      message: `Password updated for ${user.name} (${user.role}).`,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

async function updateStaffCredentials(req, res, next) {
  try {
    const user = await hodService.updateStaffCredentials(req.params.id, {
      name: req.body.name,
      email: req.body.email,
      username: req.body.username,
      newPassword: req.body.newPassword,
    });
    res.status(200).json({
      success: true,
      message: `Updated ${user.name} (${user.role}).`,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteStaff(req, res, next) {
  try {
    const removed = await hodService.deleteStaffAccount(req.params.id);
    const message = removed.revertedToStudent
      ? `Removed ${removed.previousRole} access for ${removed.name}. Account reverted to STUDENT with default password.`
      : `Deleted ${removed.name} (${removed.role}).`;
    res.status(200).json({
      success: true,
      message,
      data: removed,
    });
  } catch (err) {
    next(err);
  }
}

async function exportYearAllTimeExcel(req, res, next) {
  try {
    const { buffer, year } = await reportService.generateYearAllTimeExcel({
      user: req.user,
      year: req.query.year,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      session: req.query.session,
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="CAI-${year}-Year-All-Time-Attendance.xlsx"`
    );
    res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
}

async function getBriefing(req, res, next) {
  try {
    validateOptionalDate(req.query.date);
    const data = await hodService.getHodBriefing({
      date: req.query.date || getTodayIST(),
      session: req.query.session,
    });
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getShortage(req, res, next) {
  try {
    const data = await hodService.getShortageReport({
      threshold: req.query.threshold,
      direction: req.query.direction,
      year: req.query.year,
      sectionCode: req.query.sectionCode,
      search: req.query.search,
      minConsecutive: req.query.minConsecutive,
      session: req.query.session,
    });
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function exportShortageExcel(req, res, next) {
  try {
    const data = await hodService.getShortageReport({
      threshold: req.query.threshold,
      direction: req.query.direction,
      year: req.query.year,
      sectionCode: req.query.sectionCode,
      search: req.query.search,
      minConsecutive: req.query.minConsecutive,
      session: req.query.session,
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'AI Dept. Attendance System';
    const label =
      data.minConsecutive > 0
        ? `Consecutive ${data.minConsecutive}+ Days Absent`
        : data.direction === 'above'
          ? `Above ${data.threshold}% Attendance`
          : `Below ${data.threshold}% Shortage`;

    const headers = [
      'S.No',
      'Roll Number',
      'Student Name',
      'Year',
      'Section',
      'Present',
      'Absent',
      'Working Days',
      'Percentage (%)',
      `Days Needed (${data.threshold}%)`,
      'Consecutive Absents',
      'Recent Absent Dates',
    ];

    const writeSectionSheet = (secLabel, sectionRows) => {
      const sheet = workbook.addWorksheet(`CAI-${secLabel}`.slice(0, 31));
      sheet.mergeCells('A1:L1');
      const titleCell = sheet.getCell('A1');
      titleCell.value = `CAI-${secLabel} — ${label}`;
      titleCell.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      sheet.getRow(1).height = 28;

      const headerRow = sheet.addRow(headers);
      headerRow.font = { bold: true, color: { argb: 'FF1E293B' } };
      headerRow.eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        };
      });

      if (sectionRows.length === 0) {
        const emptyRow = sheet.addRow(['No students found for this filter.']);
        sheet.mergeCells(`A${emptyRow.number}:L${emptyRow.number}`);
        emptyRow.getCell(1).alignment = { horizontal: 'center' };
        emptyRow.getCell(1).font = { italic: true, color: { argb: 'FF64748B' } };
      } else {
        sectionRows.forEach((r, idx) => {
          const row = sheet.addRow([
            idx + 1,
            r.rollNumber,
            r.name,
            r.year,
            r.sectionCode,
            r.presentDays,
            r.absentDays,
            r.workingDays,
            r.percentage,
            r.daysNeeded,
            r.consecutiveAbsentDays,
            (r.lastAbsentDates || []).join(', '),
          ]);
          const pctCell = row.getCell(9);
          pctCell.font = {
            bold: true,
            color: {
              argb:
                r.percentage >= 75
                  ? 'FF15803D'
                  : r.percentage < 65
                    ? 'FFB91C1C'
                    : 'FFB45309',
            },
          };
          pctCell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: {
              argb:
                r.percentage >= 75
                  ? 'FFDCFCE7'
                  : r.percentage < 65
                    ? 'FFFEE2E2'
                    : 'FFFEF3C7',
            },
          };
          row.eachCell((cell, col) => {
            if (col !== 3 && col !== 12) cell.alignment = { horizontal: 'center' };
          });
        });
      }

      sheet.columns = [
        { width: 7 },
        { width: 16 },
        { width: 32 },
        { width: 8 },
        { width: 10 },
        { width: 10 },
        { width: 10 },
        { width: 14 },
        { width: 15 },
        { width: 18 },
        { width: 20 },
        { width: 34 },
      ];
    };

    const { SECTION_CODES, YEAR_SECTIONS_MAP } = require('../config/constants');
    const selectedSection = req.query.sectionCode
      ? String(req.query.sectionCode).trim().toUpperCase()
      : '';
    const selectedYear = req.query.year ? String(req.query.year).trim().toUpperCase() : '';

    if (selectedSection) {
      writeSectionSheet(selectedSection, data.records);
    } else {
      const targetSections = selectedYear
        ? (YEAR_SECTIONS_MAP && YEAR_SECTIONS_MAP[selectedYear]) ||
          SECTION_CODES.filter((c) => c.startsWith(`${selectedYear}-`))
        : SECTION_CODES;

      const bySection = new Map();
      for (const sec of targetSections) bySection.set(sec, []);
      for (const r of data.records) {
        if (!bySection.has(r.sectionCode)) bySection.set(r.sectionCode, []);
        bySection.get(r.sectionCode).push(r);
      }

      for (const [sec, secRows] of bySection.entries()) {
        writeSectionSheet(sec, secRows);
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const scopeSuffix = selectedSection
      ? `-${selectedSection}`
      : selectedYear
        ? `-${selectedYear}-Year`
        : '-All-Sections';
    const fname =
      data.minConsecutive > 0
        ? `CAI-consecutive-absent-${data.minConsecutive}plus${scopeSuffix}.xlsx`
        : `CAI-attendance-${data.direction}-${data.threshold}${scopeSuffix}.xlsx`;

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
    res.status(200).send(buffer);
  } catch (err) {
    next(err);
  }
}

async function exportBackup(req, res, next) {
  try {
    const backup = await hodService.exportDatabaseBackup();
    const filename = `ai-dept-backup-${backup.todayIST}.json`;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(JSON.stringify(backup, null, 2));
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getOverview,
  getBriefing,
  getShortage,
  exportShortageExcel,
  exportBackup,
  getSectionAbsentees,
  getDailyReport,
  getDayAttendanceRecords,
  exportCSV,
  exportExcel,
  exportYearAllTimeExcel,
  listStaff,
  createTeacher,
  assignRepByRoll,
  toggleStaffStatus,
  allotClassTeacher,
  listHolidays,
  upsertHoliday,
  deleteHoliday,
  resetStudentPassword,
  updateStaffPassword,
  updateStaffCredentials,
  deleteStaff,
};
