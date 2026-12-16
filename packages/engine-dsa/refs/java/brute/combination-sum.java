import java.util.*;

class Solution {
    private int[] nums;
    private int target;
    private final List<Integer> pick = new ArrayList<>();
    private final List<int[]> out = new ArrayList<>();

    private void go(int i) {
        if (i == nums.length) {
            int sum = 0;
            for (int v : pick) sum += v;
            if (sum == target) out.add(pick.stream().mapToInt(Integer::intValue).toArray());
            return;
        }
        for (int c = target / nums[i]; c >= 0; c--) {
            for (int t = 0; t < c; t++) pick.add(nums[i]);
            go(i + 1);
            for (int t = 0; t < c; t++) pick.remove(pick.size() - 1);
        }
    }

    public int[][] solve(int[] candidates, int target) {
        nums = candidates.clone();
        Arrays.sort(nums);
        this.target = target;
        go(0);
        return out.toArray(new int[0][]);
    }
}
