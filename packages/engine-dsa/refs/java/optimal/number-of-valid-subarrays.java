class Solution {
    public int solve(int[] nums) {
        int n = nums.length, sp = 0, count = 0;
        int[] st = new int[n];
        for (int i = n - 1; i >= 0; i--) {
            while (sp > 0 && nums[st[sp - 1]] >= nums[i]) sp--;
            count += (sp > 0 ? st[sp - 1] : n) - i;
            st[sp++] = i;
        }
        return count;
    }
}
