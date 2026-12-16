class Solution {
    public long[] solve(long[] nums) {
        long once = 0, twice = 0;
        for (int i = 0; i < nums.length; i++) {
            int c = 0;
            for (int j = 0; j < nums.length; j++) {
                if (nums[j] == nums[i]) c++;
            }
            if (c == 1) once = nums[i];
            else if (c == 2) twice = nums[i];
        }
        return new long[] { once, twice };
    }
}
