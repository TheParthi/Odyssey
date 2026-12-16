import java.util.*;

class Solution {
    public int solve(int[] dist, double hour) {
        int n = dist.length;
        long budget = Math.round(hour * 100);
        if (budget <= (long) (n - 1) * 100) return -1;
        long speed = 0;
        boolean late = true;
        while (late) {
            speed++;
            long whole = 0;
            for (int i = 0; i < n - 1; i++) whole += (dist[i] + speed - 1) / speed;
            late = (whole * speed + dist[n - 1]) * 100 > budget * speed;
        }
        return (int) speed;
    }
}
