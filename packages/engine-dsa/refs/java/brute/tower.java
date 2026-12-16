import java.util.*;

class Solution {
    public int solve(int[] nums) {
        List<Integer> tops = new ArrayList<>();
        for (int x : nums) {
            int pick = -1;
            for (int t = 0; t < tops.size(); t++) {
                if (tops.get(t) > x && (pick == -1 || tops.get(t) < tops.get(pick))) pick = t;
            }
            if (pick == -1) tops.add(x);
            else tops.set(pick, x);
        }
        return tops.size();
    }
}
