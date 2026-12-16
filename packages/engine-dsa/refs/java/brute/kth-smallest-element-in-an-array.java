class Solution {
    public int solve(int[] nums, int k) {
        int[] a = nums.clone();
        java.util.Arrays.sort(a);
        return a[k - 1];
    }
}
