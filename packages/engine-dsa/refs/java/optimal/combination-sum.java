import java.util.*;

class Solution {
    private final List<int[]> out = new ArrayList<>();
    private final List<Integer> pick = new ArrayList<>();
    private int[] nums;

    public int[][] solve(int[] candidates, int target) {
        nums = candidates.clone();
        Arrays.sort(nums);
        go(0, target);
        return out.toArray(new int[0][]);
    }

    private void go(int start, int remain) {
        if (remain == 0) {
            out.add(pick.stream().mapToInt(Integer::intValue).toArray());
            return;
        }
        for (int j = start; j < nums.length && nums[j] <= remain; j++) {
            pick.add(nums[j]);
            go(j, remain - nums[j]);
            pick.remove(pick.size() - 1);
        }
    }
}
