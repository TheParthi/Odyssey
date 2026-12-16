import java.util.*;

class MyCalendarThree {
    private final List<int[]> events = new ArrayList<>();

    int book(int start, int end) {
        events.add(new int[] {start, end});
        int best = 0;
        for (int[] ev : events) {
            int p = ev[0];
            int cover = 0;
            for (int[] other : events) if (other[0] <= p && p < other[1]) cover++;
            best = Math.max(best, cover);
        }
        return best;
    }
}

class Solution {
    public int[] solve(int[][] books) {
        MyCalendarThree cal = new MyCalendarThree();
        int[] out = new int[books.length];
        for (int i = 0; i < books.length; i++) out[i] = cal.book(books[i][0], books[i][1]);
        return out;
    }
}
