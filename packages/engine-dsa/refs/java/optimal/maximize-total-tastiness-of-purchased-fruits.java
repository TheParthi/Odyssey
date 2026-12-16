import java.util.*;

class Solution {
    public int solve(int[] price, int[] tastiness, int maxAmount, int maxCoupons) {
        int[][] dp = new int[maxAmount + 1][maxCoupons + 1];
        for (int i = 0; i < price.length; i++) {
            int half = price[i] / 2;
            for (int j = maxAmount; j >= half; j--) {
                for (int k = maxCoupons; k >= 0; k--) {
                    if (j >= price[i]) dp[j][k] = Math.max(dp[j][k], dp[j - price[i]][k] + tastiness[i]);
                    if (k > 0) dp[j][k] = Math.max(dp[j][k], dp[j - half][k - 1] + tastiness[i]);
                }
            }
        }
        return dp[maxAmount][maxCoupons];
    }
}
