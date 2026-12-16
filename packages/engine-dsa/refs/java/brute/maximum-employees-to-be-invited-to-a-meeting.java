import java.util.*;

class Solution {
    public int solve(int[] favorite) {
        int n = favorite.length;
        int[] tail = new int[n];
        int bigCycle = 0;
        for (int s = 0; s < n; s++) {
            List<Integer> seen = new ArrayList<>();
            seen.add(s);
            int cur = favorite[s];
            while (!seen.contains(cur)) {
                seen.add(cur);
                cur = favorite[cur];
            }
            int start = seen.indexOf(cur);
            int loop = seen.size() - start;
            if (loop > 2) bigCycle = Math.max(bigCycle, loop);
            else tail[cur] = Math.max(tail[cur], start);
        }
        int pairs = 0;
        for (int a = 0; a < n; a++) {
            if (favorite[favorite[a]] == a && a < favorite[a]) pairs += 2 + tail[a] + tail[favorite[a]];
        }
        return Math.max(bigCycle, pairs);
    }
}
