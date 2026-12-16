import java.util.*;

class Solution {
    private int[] nums;
    private List<Integer> out;

    private void go(int i, int sum) {
        if (i == nums.length) { out.add(sum); return; }
        go(i + 1, sum + nums[i]);
        go(i + 1, sum);
    }

    public int[] solve(int[] nums) {
        this.nums = nums;
        out = new ArrayList<>();
        go(0, 0);
        int[] res = out.stream().mapToInt(Integer::intValue).toArray();
        Arrays.sort(res);
        return res;
    }
}
