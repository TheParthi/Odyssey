import java.util.*;

class Solution {
    private void trace(int k, List<String> out) {
        out.add("enter " + k);
        if (k > 0) trace(k - 1, out);
        out.add("exit " + k);
    }

    public String[] solve(int n) {
        List<String> out = new ArrayList<>();
        trace(n, out);
        return out.toArray(new String[0]);
    }
}
