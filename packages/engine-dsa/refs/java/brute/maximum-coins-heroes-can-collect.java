import java.util.*;

class Solution {
    public int[] solve(int[] heroes, int[] monsters, int[] coins) {
        int[] ans = new int[heroes.length];
        for (int i = 0; i < heroes.length; i++) {
            int total = 0;
            for (int j = 0; j < monsters.length; j++) {
                if (monsters[j] <= heroes[i]) {
                    total += coins[j];
                }
            }
            ans[i] = total;
        }
        return ans;
    }
}
