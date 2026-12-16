import java.util.*;

class Solution {
    public int solve(int n, int[][] relations) {
        boolean[] done = new boolean[n + 1];
        int taken = 0, semesters = 0;
        while (taken < n) {
            List<Integer> ready = new ArrayList<>();
            for (int c = 1; c <= n; c++) {
                if (done[c]) continue;
                boolean ok = true;
                for (int[] rel : relations) if (rel[1] == c && !done[rel[0]]) ok = false;
                if (ok) ready.add(c);
            }
            if (ready.isEmpty()) return -1;
            for (int c : ready) done[c] = true;
            taken += ready.size();
            semesters++;
        }
        return semesters;
    }
}
