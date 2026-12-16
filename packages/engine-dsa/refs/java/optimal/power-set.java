import java.util.*;

class Solution {
    private final List<int[]> out = new ArrayList<>();
    private final Deque<Integer> picked = new ArrayDeque<>();
    private int[] nums;

    public int[][] solve(int[] nums) {
        this.nums = nums;
        go(0);
        return out.toArray(new int[0][]);
    }

    private void go(int i) {
        if (i == nums.length) {
            int[] cur = new int[picked.size()];
            int k = 0;
            for (Iterator<Integer> it = picked.descendingIterator(); it.hasNext(); ) cur[k++] = it.next();
            out.add(cur);
            return;
        }
        go(i + 1);
        picked.push(nums[i]);
        go(i + 1);
        picked.pop();
    }
}
