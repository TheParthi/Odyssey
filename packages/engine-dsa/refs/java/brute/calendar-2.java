import java.util.*;

class MyCalendarTwo {
    private final List<int[]> events = new ArrayList<>();

    boolean book(int start, int end) {
        for (int i = 0; i < events.size(); i++) {
            for (int j = i + 1; j < events.size(); j++) {
                int lo = Math.max(Math.max(events.get(i)[0], events.get(j)[0]), start);
                int hi = Math.min(Math.min(events.get(i)[1], events.get(j)[1]), end);
                if (lo < hi) return false;
            }
        }
        events.add(new int[] {start, end});
        return true;
    }
}

class Solution {
    public boolean[] solve(int[][] books) {
        MyCalendarTwo cal = new MyCalendarTwo();
        boolean[] out = new boolean[books.length];
        for (int i = 0; i < books.length; i++) out[i] = cal.book(books[i][0], books[i][1]);
        return out;
    }
}
