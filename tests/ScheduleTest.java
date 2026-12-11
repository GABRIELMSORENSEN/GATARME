import com.gatarme.app.Schedule;
import java.time.*;
import java.util.*;

public class ScheduleTest {
  static int count = 0;
  static ZoneId zone = ZoneId.of("America/Cuiaba");

  static void check(boolean b, String name) {
    count++;
    if (!b) throw new AssertionError(name);
  }

  static long at(String s) {
    return LocalDateTime.parse(s).atZone(zone).toInstant().toEpochMilli();
  }

  static Schedule job() {
    Schedule s = new Schedule();
    s.anchor = LocalDate.of(2026, 9, 15);
    s.start = LocalTime.of(7, 0);
    return s;
  }

  public static void main(String[] args) {
    Schedule a = job();
    check(a.next(at("2026-09-15T00:00"), zone) == at("2026-09-15T06:00"), "first 12x36");
    check(a.next(at("2026-09-15T06:00"), zone) == at("2026-09-17T06:00"), "dismiss continues");
    Schedule b = job();
    b.anchor = b.anchor.plusDays(1);
    b.start = LocalTime.of(19, 0);
    check(b.next(at("2026-09-15T06:00"), zone) == at("2026-09-16T18:00"), "independent second job");
    a.offsets = Arrays.asList(-90, -30, 0);
    check(a.next(at("2026-09-15T05:30"), zone) == at("2026-09-15T06:30"), "multiple alarms");
    a.skip.add(a.anchor);
    check(a.next(at("2026-09-15T00:00"), zone) == at("2026-09-17T05:30"), "skip holiday");
    a = job();
    a.start = LocalTime.of(19, 0);
    check(a.covers(LocalDate.of(2026, 9, 16)), "overnight calendar");
    check(!a.covers(LocalDate.of(2026, 9, 14)), "before anchor");
    a = job();
    a.work = 24;
    a.rest = 48;
    check(a.next(at("2026-09-15T06:00"), zone) == at("2026-09-18T06:00"), "24x48");
    a = job();
    a.work = 12;
    a.rest = 24;
    check(a.next(at("2026-09-15T06:00"), zone) == at("2026-09-16T18:00"), "36h cycle changes time");
    a = job();
    a.mode = "days";
    a.work = 6;
    a.rest = 1;
    check(a.starts(a.anchor, a.anchor.plusDays(13)).size() == 12, "6x1 two weeks");
    a.mode = "pattern";
    a.pattern = "111100";
    check(a.starts(a.anchor, a.anchor.plusDays(11)).size() == 8, "pattern");
    a = job();
    a.mode = "weekly";
    a.weekdays = new HashSet<>(Arrays.asList(1, 3, 5));
    a.dayTimes.put(3, LocalTime.of(9, 0));
    check(a.next(at("2026-09-15T00:00"), zone) == at("2026-09-16T08:00"), "weekday-specific time");
    a = job();
    a.start = LocalTime.of(0, 20);
    check(
        a.next(at("2026-09-14T00:00"), zone) == at("2026-09-14T23:20"),
        "alarm before first shift date");
    a = job();
    a.anchor = LocalDate.of(2024, 2, 28);
    check(a.next(at("2024-02-28T06:00"), zone) == at("2024-03-01T06:00"), "leap year");
    a = job();
    a.anchor = LocalDate.of(2026, 3, 7);
    ZoneId ny = ZoneId.of("America/New_York");
    long start = LocalDateTime.of(2026, 3, 7, 6, 0).atZone(ny).toInstant().toEpochMilli();
    check(
        a.next(start, ny)
            == LocalDateTime.of(2026, 3, 9, 6, 0).atZone(ny).toInstant().toEpochMilli(),
        "DST preserves civil time");
    for (int[] p :
        new int[][] {
          {12, 36}, {12, 24}, {12, 48}, {24, 24}, {24, 48}, {24, 72}, {24, 96}, {36, 12}, {48, 96}
        }) {
      a = job();
      a.work = p[0];
      a.rest = p[1];
      long last = at("2026-09-14T00:00");
      for (int i = 0; i < 100; i++) {
        long n = a.next(last, zone);
        check(n > last, "monotonic recurring alarms");
        last = n;
      }
    }
    a = job();
    a.mode = "pattern";
    a.pattern = "1100";
    a.patternTimes.put(1, LocalTime.of(19, 0));
    check(
        a.next(at("2026-09-15T06:00"), zone) == at("2026-09-16T18:00"),
        "rotating day and night shifts");
    // Two independent 12x36 jobs across month/year boundaries: exact start and continuation.
    a = job();
    a.anchor = LocalDate.of(2026, 12, 30);
    a.start = LocalTime.of(19, 0);
    b = job();
    b.anchor = LocalDate.of(2026, 12, 31);
    check(
        a.intervals(LocalDate.of(2026, 12, 30))
            .get(0)[0]
            .equals(LocalDateTime.parse("2026-12-30T19:00")),
        "night starts on anchor");
    check(
        a.intervals(LocalDate.of(2026, 12, 31))
            .get(0)[1]
            .equals(LocalDateTime.parse("2026-12-31T07:00")),
        "continuation ends next morning");
    check(
        a.covers(LocalDate.of(2026, 12, 31)) && b.covers(LocalDate.of(2026, 12, 31)),
        "both work colors on overlap day");
    check(
        a.starts(LocalDate.of(2026, 12, 31), LocalDate.of(2026, 12, 31)).isEmpty(),
        "continuation not new shift");
    check(
        a.starts(LocalDate.of(2027, 1, 1), LocalDate.of(2027, 1, 1)).size() == 1,
        "cycle crosses year");
    a.offsets = Arrays.asList(-1440);
    check(!a.covers(LocalDate.of(2026, 12, 29)), "alarm advance does not color previous day");
    a.skip.add(LocalDate.of(2026, 12, 30));
    check(!a.covers(LocalDate.of(2026, 12, 31)), "skipped night has no continuation");
    a = job();
    a.start = LocalTime.NOON;
    check(!a.covers(a.anchor.plusDays(1)), "midnight end excludes following date");
    a.mode = "weekly";
    a.weekdays = new HashSet<>(Arrays.asList(2));
    a.dayTimes.put(2, LocalTime.of(19, 0));
    check(
        a.intervals(a.anchor.plusDays(1)).get(0)[0].getHour() == 19,
        "weekly override colors overnight correctly");
    // Compare calendar intervals with an independently expanded timeline for every preset.
    for (int[] p : new int[][] {{12, 36}, {12, 24}, {24, 48}, {24, 72}, {48, 96}, {168, 12}}) {
      a = job();
      a.work = p[0];
      a.rest = p[1];
      a.start = LocalTime.of(19, 0);
      for (int day = 0; day < 100; day++) {
        LocalDate date = a.anchor.plusDays(day);
        int expected = 0;
        for (LocalDateTime t = a.anchor.atTime(a.start);
            t.isBefore(date.plusDays(1).atStartOfDay());
            t = t.plusHours(p[0] + p[1]))
          if (t.plusHours(p[0]).isAfter(date.atStartOfDay())) expected++;
        check(a.intervals(date).size() == expected, "calendar matches independent shift timeline");
        check(a.covers(date) == (expected > 0), "calendar covers agrees with intervals");
      }
    }
    a = job();
    a.mode = "once";
    a.offsets = Arrays.asList(0);
    check(a.next(at("2026-09-15T06:59"), zone) == at("2026-09-15T07:00"), "one-time reminder");
    check(a.next(at("2026-09-15T07:00"), zone) == 0, "one-time does not repeat");
    check(a.covers(a.anchor) && !a.covers(a.anchor.plusDays(1)), "event only on its date");
    a.anchor = LocalDate.of(2040, 1, 1);
    check(
        a.next(at("2026-12-11T00:00"), zone) == at("2040-01-01T07:00"),
        "far-future event schedules");
    a.mode = "yearly";
    a.anchor = LocalDate.of(2020, 12, 31);
    check(
        a.next(at("2026-12-31T07:00"), zone) == at("2027-12-31T07:00"),
        "annual re-arms following year");
    check(
        a.covers(LocalDate.of(2027, 12, 31)) && !a.covers(LocalDate.of(2019, 12, 31)),
        "annual respects anchor");
    a.anchor = LocalDate.of(2096, 2, 29);
    check(
        a.next(at("2096-02-29T07:00"), zone) == at("2104-02-29T07:00"),
        "Feb29 across nonleap century");
    check(!a.covers(LocalDate.of(2100, 2, 28)), "Feb29 never silently moved");
    check(a.covers(LocalDate.of(2104, 2, 29)), "Feb29 leap-year calendar");
    System.out.println("PASS: " + count + " recurrence assertions");
  }
}
