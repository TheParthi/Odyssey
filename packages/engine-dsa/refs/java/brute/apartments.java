import java.util.*;

class Solution {
    public int solve(int[] applicants, int[] apartments, int k) {
        int[] want = applicants.clone();
        Arrays.sort(want);
        boolean[] taken = new boolean[apartments.length];
        int matched = 0;
        for (int size : want) {
            int pick = -1;
            for (int j = 0; j < apartments.length; j++) {
                if (!taken[j] && Math.abs((long) apartments[j] - size) <= k && (pick == -1 || apartments[j] < apartments[pick])) pick = j;
            }
            if (pick != -1) {
                taken[pick] = true;
                matched++;
            }
        }
        return matched;
    }
}
