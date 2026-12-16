class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        int count = 0;
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                for (int k = 0; k < n; k++) {
                    if (i == j || j == k || i == k) continue;
                    int s = nums[i] + nums[j] + nums[k];
                    int hits = (s % nums[i] == 0 ? 1 : 0) + (s % nums[j] == 0 ? 1 : 0) + (s % nums[k] == 0 ? 1 : 0);
                    if (hits == 1) count++;
                }
            }
        }
        return count;
    }
}
