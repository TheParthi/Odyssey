import java.math.BigInteger;

class Solution {
    private int[] nums;
    private BigInteger k;

    private int count(int i, BigInteger top, BigInteger bottom) {
        if (i == nums.length) return top.equals(k.multiply(bottom)) ? 1 : 0;
        BigInteger x = BigInteger.valueOf(nums[i]);
        return count(i + 1, top.multiply(x), bottom) + count(i + 1, top, bottom.multiply(x)) + count(i + 1, top, bottom);
    }

    public int solve(int[] nums, long k) {
        this.nums = nums;
        this.k = BigInteger.valueOf(k);
        return count(0, BigInteger.ONE, BigInteger.ONE);
    }
}
