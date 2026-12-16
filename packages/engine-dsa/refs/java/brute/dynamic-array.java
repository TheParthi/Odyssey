class Solution {
    public String solve(int[] nums) {
        int n = nums.length;
        final int MAX = 10;
        int[] block = new int[MAX];
        int pos = 0;
        for (int i = 0; i < n; i++) { block[i] = nums[pos]; pos++; }
        String out = "";
        for (int i = 0; i < n; i++) out = i == 0 ? String.valueOf(block[i]) : out + " " + block[i];
        return out;
    }
}
