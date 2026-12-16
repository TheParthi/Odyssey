import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        if (nums.length <= 1) return nums.clone();
        int pivot = nums[nums.length - 1];
        int[] less = Arrays.stream(nums).filter(x -> x < pivot).toArray();
        int[] same = Arrays.stream(nums).filter(x -> x == pivot).toArray();
        int[] more = Arrays.stream(nums).filter(x -> x > pivot).toArray();
        int[] a = solve(less), b = solve(more);
        int[] out = new int[nums.length];
        System.arraycopy(a, 0, out, 0, a.length);
        System.arraycopy(same, 0, out, a.length, same.length);
        System.arraycopy(b, 0, out, a.length + same.length, b.length);
        return out;
    }
}
