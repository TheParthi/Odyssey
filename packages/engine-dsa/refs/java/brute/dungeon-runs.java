import java.util.*;

class Solution {
    public int solve(int hp, int[] damage, int[] requirement) {
        int n = damage.length;
        int total = 0;
        for (int j = 0; j < n; j++) {
            long health = hp;
            for (int i = j; i < n; i++) {
                health -= damage[i];
                if (health >= requirement[i]) total++;
            }
        }
        return total;
    }
}
