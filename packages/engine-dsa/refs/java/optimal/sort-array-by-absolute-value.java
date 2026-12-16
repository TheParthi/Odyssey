class Solution {
    public int[] solve(int[] nums) {
        int[] count = new int[201];
        for (int x : nums) count[x + 100]++;
        int[] out = new int[nums.length];
        int k = 0;
        for (int v = 0; v <= 100; v++) {
            for (int c = 0; c < count[100 - v]; c++) out[k++] = -v;
            if (v == 0) continue;
            for (int c = 0; c < count[100 + v]; c++) out[k++] = v;
        }
        return out;
    }
}
