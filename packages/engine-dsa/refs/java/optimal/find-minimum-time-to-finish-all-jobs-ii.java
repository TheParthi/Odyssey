import java.util.*;

class Solution {
    public int solve(int[] jobs, int[] workers) {
        int[] a = jobs.clone(), b = workers.clone();
        Arrays.sort(a);
        Arrays.sort(b);
        int days = 0;
        for (int i = 0; i < a.length; i++) days = Math.max(days, (a[i] + b[i] - 1) / b[i]);
        return days;
    }
}
