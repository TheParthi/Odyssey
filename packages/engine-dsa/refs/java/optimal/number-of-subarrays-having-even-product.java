class Solution {
    public int solve(int[] nums) {
        long count = 0;
        int lastEven = -1;
        for (int i = 0; i < nums.length; i++) {
            if (nums[i] % 2 == 0) lastEven = i;
            count += lastEven + 1;
        }
        return (int) count;
    }
}
