import java.util.*;

class Solution {
    static boolean isGood(long num) {
        String text = String.valueOf(num);
        boolean up = true, down = true;
        for (int i = 1; i < text.length(); i++) {
            if (text.charAt(i) <= text.charAt(i - 1)) up = false;
            if (text.charAt(i) >= text.charAt(i - 1)) down = false;
        }
        return up || down;
    }

    static long goodSumsUpTo(long x) {
        Map<Integer, Long> free = new HashMap<>();
        int tight = 0;
        for (char ch : String.valueOf(x).toCharArray()) {
            int dx = ch - '0';
            Map<Integer, Long> next = new HashMap<>();
            for (Map.Entry<Integer, Long> e : free.entrySet())
                for (int d = 0; d <= 9; d++) next.merge(e.getKey() + d, e.getValue(), Long::sum);
            for (int d = 0; d < dx; d++) next.merge(tight + d, 1L, Long::sum);
            free = next;
            tight += dx;
        }
        free.merge(tight, 1L, Long::sum);
        long total = 0;
        for (Map.Entry<Integer, Long> e : free.entrySet()) if (isGood(e.getKey())) total += e.getValue();
        return total;
    }

    public int solve(int l, int r) {
        long count = goodSumsUpTo(r) - goodSumsUpTo((long) l - 1);
        Deque<long[]> stack = new ArrayDeque<>();
        for (int d = 1; d <= 9 && d <= r; d++) stack.push(new long[] { d, d, 0 });
        while (!stack.isEmpty()) {
            long[] top = stack.pop();
            long v = top[0], ds = top[1], dir = top[2];
            if (v >= l && !isGood(ds)) count++;
            long last = v % 10;
            for (long d = dir >= 0 ? last + 1 : 10; d <= 9 && v * 10 + d <= r; d++) stack.push(new long[] { v * 10 + d, ds + d, 1 });
            for (long d = 0; dir <= 0 && d < last && v * 10 + d <= r; d++) stack.push(new long[] { v * 10 + d, ds + d, -1 });
        }
        return (int) count;
    }
}
