class Solution {
    public int solve(int[] nums) {
        int[] a = nums.clone();
        int count = 0;
        for (int i = 1; i < a.length - 1; i++) {
            if (a[i] == 0 && a[i - 1] == 1 && a[i + 1] == 1) { a[i + 1] = 0; count++; }
        }
        return count;
    }
}
