import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        final int B = 4;
        List<Integer> kids = new ArrayList<>(List.of(-1, -1));
        List<Integer> cnt = new ArrayList<>(List.of(0));
        int total = 0, p = 0;
        for (int i = 0; i <= nums.length; i++) {
            p = i == 0 ? 0 : p ^ nums[i - 1];
            int node = 0;
            for (int b = B - 1; b >= 0 && node != -1; b--) {
                int bit = (p >> b) & 1;
                if (((k >> b) & 1) == 0) {
                    int other = kids.get(2 * node + 1 - bit);
                    if (other != -1) total += cnt.get(other);
                    node = kids.get(2 * node + bit);
                } else node = kids.get(2 * node + 1 - bit);
            }
            if (node != -1) total += cnt.get(node);
            node = 0;
            for (int b = B - 1; b >= 0; b--) {
                int bit = (p >> b) & 1;
                if (kids.get(2 * node + bit) == -1) { kids.set(2 * node + bit, cnt.size()); kids.add(-1); kids.add(-1); cnt.add(0); }
                node = kids.get(2 * node + bit);
                cnt.set(node, cnt.get(node) + 1);
            }
        }
        return total;
    }
}
