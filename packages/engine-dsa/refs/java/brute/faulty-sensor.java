import java.util.*;

class Solution {
    public int solve(int[] sensor1, int[] sensor2) {
        int n = sensor1.length;
        boolean fits1 = false, fits2 = false;
        for (int d = 0; d < n; d++) {
            boolean ok1 = sensor1[n - 1] != sensor2[d];
            boolean ok2 = sensor2[n - 1] != sensor1[d];
            for (int j = 0; j < n - 1; j++) {
                int from = j < d ? j : j + 1;
                if (sensor1[j] != sensor2[from]) ok1 = false;
                if (sensor2[j] != sensor1[from]) ok2 = false;
            }
            if (ok1) fits1 = true;
            if (ok2) fits2 = true;
        }
        if (fits1 && !fits2) return 1;
        if (fits2 && !fits1) return 2;
        return -1;
    }
}
