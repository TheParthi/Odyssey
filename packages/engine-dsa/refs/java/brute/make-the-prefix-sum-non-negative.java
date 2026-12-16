import java.util.*;

class Solution {
    public int solve(int[] nums) {
        List<Integer> taken = new ArrayList<>();
        long sum = 0;
        int moves = 0;
        for (int v : nums) {
            sum += v;
            if (v < 0) taken.add(v);
            if (sum < 0) {
                int worst = 0;
                for (int k = 1; k < taken.size(); k++) if (taken.get(k) < taken.get(worst)) worst = k;
                sum -= taken.get(worst);
                taken.remove(worst);
                moves++;
            }
        }
        return moves;
    }
}
