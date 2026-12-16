import java.util.*;

class Solution {
    public int[] solve(int length, int[][] updates) {
        int[] diff = new int[length + 1];
        for (int[] u : updates) {
            diff[u[0]] += u[2];
            diff[u[1] + 1] -= u[2];
        }
        int[] arr = new int[length];
        int running = 0;
        for (int i = 0; i < length; i++) {
            running += diff[i];
            arr[i] = running;
        }
        return arr;
    }
}
