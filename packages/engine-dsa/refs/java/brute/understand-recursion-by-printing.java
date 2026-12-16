import java.util.*;

class Solution {
    private List<String> trace(int k) {
        if (k == 0) return new ArrayList<>(List.of("enter 0", "exit 0"));
        List<String> inner = trace(k - 1);
        List<String> fresh = new ArrayList<>();
        fresh.add("enter " + k);
        fresh.addAll(inner);
        fresh.add("exit " + k);
        return fresh;
    }

    public String[] solve(int n) {
        return trace(n).toArray(new String[0]);
    }
}
