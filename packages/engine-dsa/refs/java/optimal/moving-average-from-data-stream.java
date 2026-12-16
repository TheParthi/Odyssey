import java.util.*;

class Solution {
    public double[] solve(int size, int[] stream) {
        long[] buf = new long[size];
        int pos = 0, count = 0;
        long sum = 0;
        double[] out = new double[stream.length];
        for (int k = 0; k < stream.length; k++) {
            sum += stream[k] - buf[pos];
            buf[pos] = stream[k];
            pos = (pos + 1) % size;
            count = Math.min(count + 1, size);
            out[k] = (double) sum / count;
        }
        return out;
    }
}
