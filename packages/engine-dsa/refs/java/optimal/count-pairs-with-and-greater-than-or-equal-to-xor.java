class Solution {
    public int solve(int[] nums) {
        int[] group = new int[32];
        int count = 0;
        for (int x : nums) {
            int top = 31 - Integer.numberOfLeadingZeros(x);
            count += group[top];
            group[top]++;
        }
        return count;
    }
}
