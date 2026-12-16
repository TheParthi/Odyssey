class Solution {
    public String solve(int[] nums) {
        int n = nums.length;
        int[] memory = new int[n + 2];
        for (int i = 0; i < n; i++) memory[2 + i] = nums[i];
        int p = 2;
        String line = "";
        for (int i = 0; i < n; i++) {
            line = line + memory[p + i];
            if (i < n - 1) line = line + " ";
        }
        return line;
    }
}
