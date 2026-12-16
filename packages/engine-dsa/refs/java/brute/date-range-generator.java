import java.util.*;

class Solution {
    public String[] solve(String start, String end, int step) {
        List<String> out = new ArrayList<>();
        int y = Integer.parseInt(start.substring(0, 4));
        int m = Integer.parseInt(start.substring(5, 7));
        int d = Integer.parseInt(start.substring(8, 10));
        int gap = 0;
        String cur = start;
        int[] base = { 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31 };
        while (cur.compareTo(end) <= 0) {
            if (gap % step == 0) out.add(cur);
            boolean leap = (y % 4 == 0 && y % 100 != 0) || y % 400 == 0;
            int len = m == 2 && leap ? 29 : base[m - 1];
            d++;
            if (d > len) {
                d = 1;
                m++;
            }
            if (m > 12) {
                m = 1;
                y++;
            }
            gap++;
            cur = String.format("%04d-%02d-%02d", y, m, d);
        }
        return out.toArray(new String[0]);
    }
}
