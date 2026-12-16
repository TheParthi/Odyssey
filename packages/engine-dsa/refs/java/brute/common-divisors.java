class Solution {
    public int solve(int[] nums) {
        int best = 0;
        for (int i = 0; i < nums.length; i++) {
            for (int j = i + 1; j < nums.length; j++) {
                int a = nums[i], b = nums[j];
                while (b != 0) {
                    int t = a % b;
                    a = b;
                    b = t;
                }
                if (a > best) best = a;
            }
        }
        return best;
    }
}
