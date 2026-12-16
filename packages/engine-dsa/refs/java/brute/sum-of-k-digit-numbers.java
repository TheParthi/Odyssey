import java.util.*;

class Solution {
    public int solve(int l, int r, int k) {
        final long M = 1000000007L;
        long m = r - l + 1;
        long digitSum = (long) (l + r) * m / 2 % M;
        long count = 1, sum = 0;
        for (int p = 0; p < k; p++) {
            sum = (sum * (10 * m % M) + digitSum * count) % M;
            count = count * m % M;
        }
        return (int) sum;
    }
}
