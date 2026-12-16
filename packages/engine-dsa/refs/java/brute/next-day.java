import java.util.*;

class Solution {
    public String solve(String date) {
        int y = Integer.parseInt(date.substring(0, 4));
        int m = Integer.parseInt(date.substring(5, 7));
        int d = Integer.parseInt(date.substring(8, 10));
        boolean leap = (y % 4 == 0 && y % 100 != 0) || y % 400 == 0;
        int[] days = { 31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31 };
        int dayOfYear = d;
        for (int k = 0; k < m - 1; k++) dayOfYear += days[k];
        int target = dayOfYear + 1;
        int yearLength = leap ? 366 : 365;
        if (target > yearLength) {
            y++;
            target = 1;
        }
        int month = 1;
        while (target > days[month - 1]) {
            target -= days[month - 1];
            month++;
        }
        return y + "-" + String.format("%02d", month) + "-" + String.format("%02d", target);
    }
}
