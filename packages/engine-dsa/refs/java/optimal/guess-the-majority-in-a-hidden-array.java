class Solution {
    private int[] nums;

    private int query(int a, int b, int c, int d) {
        int ones = nums[a] + nums[b] + nums[c] + nums[d];
        return ones == 2 ? 0 : (ones == 0 || ones == 4 ? 4 : 2);
    }

    public int solve(int[] nums) {
        this.nums = nums;
        int n = nums.length;
        int base = query(0, 1, 2, 3);
        int sameAs3 = 1, otherCount = 0, firstSame = 3, firstOther = n;
        for (int i = 4; i < n; i++) {
            if (query(0, 1, 2, i) == base) sameAs3++;
            else { otherCount++; firstOther = Math.min(firstOther, i); }
        }
        int ref = query(0, 1, 2, 4);
        for (int i = 0; i < 3; i++) {
            int[] r = new int[4];
            int t = 0;
            for (int x = 0; x < 5; x++) if (x != i) r[t++] = x;
            if (query(r[0], r[1], r[2], r[3]) == ref) { sameAs3++; firstSame = Math.min(firstSame, i); }
            else { otherCount++; firstOther = Math.min(firstOther, i); }
        }
        if (sameAs3 == otherCount) return -1;
        return sameAs3 > otherCount ? firstSame : firstOther;
    }
}
