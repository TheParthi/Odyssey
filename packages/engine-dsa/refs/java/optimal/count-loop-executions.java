import java.util.*;

class Solution {
    public int[] solve(Query[] queries) {
        int[] out = new int[queries.length];
        for (int i = 0; i < queries.length; i++) {
            String type = queries[i].op;
            long n = queries[i].a1;
            long bits = n == 0 ? 0 : 64 - Long.numberOfLeadingZeros(n);
            long v;
            if (type.equals("A")) v = n;
            else if (type.equals("B")) v = n * (n + 1) / 2;
            else if (type.equals("C")) v = bits;
            else v = n * bits;
            out[i] = (int) v;
        }
        return out;
    }
}
