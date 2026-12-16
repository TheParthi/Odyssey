class Solution {
    public int solve(int[] nums) {
        int smallest = -1;
        for (int i = 0; i < nums.length; i++) {
            boolean isMin = true;
            for (int j = 0; j < nums.length; j++) {
                if (nums[j] < nums[i]) isMin = false;
            }
            if (isMin) smallest = nums[i];
        }
        int sum = 0;
        int m = smallest;
        while (m > 0) {
            sum = sum + (m % 10);
            m = m / 10;
        }
        return sum % 2 == 0 ? 1 : 0;
    }
}
