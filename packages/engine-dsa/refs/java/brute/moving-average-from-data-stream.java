import java.util.*;

class Solution {
    public double[] solve(int size, int[] stream) {
        List<Integer> seen = new ArrayList<>();
        double[] out = new double[stream.length];
        for (int i = 0; i < stream.length; i++) {
            seen.add(stream[i]);
            int from = Math.max(0, seen.size() - size);
            double sum = 0;
            for (int j = from; j < seen.size(); j++) sum += seen.get(j);
            out[i] = sum / (seen.size() - from);
        }
        return out;
    }
}
