import java.util.*;

class Solution {
    public int[] solve(int[][] lists) {
        List<int[]> all = new ArrayList<>();
        for (int g = 0; g < lists.length; g++) for (int x : lists[g]) all.add(new int[]{x, g});
        all.sort((a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(a[1], b[1]));
        int[] seen = new int[lists.length];
        int covered = 0, lo = 0;
        int[] best = {all.get(0)[0], all.get(all.size() - 1)[0]};
        for (int hi = 0; hi < all.size(); hi++) {
            if (seen[all.get(hi)[1]] == 0) covered++;
            seen[all.get(hi)[1]]++;
            while (covered == lists.length) {
                if ((long) all.get(hi)[0] - all.get(lo)[0] < (long) best[1] - best[0]) best = new int[]{all.get(lo)[0], all.get(hi)[0]};
                seen[all.get(lo)[1]]--;
                if (seen[all.get(lo)[1]] == 0) covered--;
                lo++;
            }
        }
        return best;
    }
}
