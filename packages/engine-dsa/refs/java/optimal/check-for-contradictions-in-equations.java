import java.util.*;

class Solution {
    public boolean solve(String[][] equations, double[] values) {
        Map<String, String> parent = new HashMap<>();
        Map<String, Double> ratio = new HashMap<>();
        Map<String, Integer> size = new HashMap<>();
        for (int i = 0; i < equations.length; i++) {
            String a = equations[i][0], b = equations[i][1];
            for (String name : new String[] { a, b }) {
                if (!parent.containsKey(name)) {
                    parent.put(name, name);
                    ratio.put(name, 1.0);
                    size.put(name, 1);
                }
            }
            String ra = a;
            double wa = 1;
            while (!parent.get(ra).equals(ra)) {
                wa *= ratio.get(ra);
                ra = parent.get(ra);
            }
            String rb = b;
            double wb = 1;
            while (!parent.get(rb).equals(rb)) {
                wb *= ratio.get(rb);
                rb = parent.get(rb);
            }
            if (ra.equals(rb)) {
                if (Math.abs(wa / wb - values[i]) >= 1e-5) return true;
            } else if (size.get(ra) < size.get(rb)) {
                parent.put(ra, rb);
                ratio.put(ra, values[i] * wb / wa);
                size.put(rb, size.get(rb) + size.get(ra));
            } else {
                parent.put(rb, ra);
                ratio.put(rb, wa / (values[i] * wb));
                size.put(ra, size.get(ra) + size.get(rb));
            }
        }
        return false;
    }
}
