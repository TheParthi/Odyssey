import java.util.*;

class Solution {
    public int[] solve(int length, int[][] updates) {
        int[] arr = new int[length];
        for (int[] u : updates) for (int i = u[0]; i <= u[1]; i++) arr[i] += u[2];
        return arr;
    }
}
