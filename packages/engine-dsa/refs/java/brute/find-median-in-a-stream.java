import java.util.*;

class Solution {
    public double[] solve(int[] arr) {
        List<Integer> sorted = new ArrayList<>();
        double[] medians = new double[arr.length];
        for (int i = 0; i < arr.length; i++) {
            int x = arr[i];
            int pos = sorted.size();
            while (pos > 0 && sorted.get(pos - 1) > x) pos--;
            sorted.add(pos, x);
            int m = sorted.size();
            if (m % 2 == 1) medians[i] = sorted.get((m - 1) / 2);
            else medians[i] = ((long) sorted.get(m / 2 - 1) + sorted.get(m / 2)) / 2.0;
        }
        return medians;
    }
}
