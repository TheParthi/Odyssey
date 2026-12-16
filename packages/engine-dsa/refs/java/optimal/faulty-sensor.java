import java.util.*;

class Solution {
    public int solve(int[] sensor1, int[] sensor2) {
        int n = sensor1.length, i = 0;
        while (i < n - 1 && sensor1[i] == sensor2[i]) i++;
        while (i < n - 1) {
            if (sensor1[i + 1] != sensor2[i]) return 1;
            if (sensor2[i + 1] != sensor1[i]) return 2;
            i++;
        }
        return -1;
    }
}
