class Solution {
    public int[] solve(int[] nums) {
        int largest = nums[0], smallest = nums[0];
        for (int i = 0; i < nums.length; i++) {
            boolean beaten = false, undercut = false;
            for (int j = 0; j < nums.length; j++) {
                if (nums[j] > nums[i]) beaten = true;
                if (nums[j] < nums[i]) undercut = true;
            }
            if (!beaten) largest = nums[i];
            if (!undercut) smallest = nums[i];
        }
        return new int[] {largest, smallest};
    }
}
