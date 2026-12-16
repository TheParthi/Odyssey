class Solution {
    public int solve(int[] nums) {
        long count = 0;
        for (int i = 0; i < nums.length; i++) {
            boolean hasEven = false;
            for (int j = i; j < nums.length; j++) {
                if (nums[j] % 2 == 0) hasEven = true;
                if (hasEven) count++;
            }
        }
        return (int) count;
    }
}
