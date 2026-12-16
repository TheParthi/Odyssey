import java.util.*;

class Solution {
    private List<Map<Character, Integer>> kids = new ArrayList<>();
    private List<Integer> pass = new ArrayList<>(), end = new ArrayList<>();

    private int newNode() { kids.add(new HashMap<>()); pass.add(0); end.add(0); return kids.size() - 1; }

    private int find(String w) {
        int node = 0;
        for (char c : w.toCharArray()) {
            Integer nx = kids.get(node).get(c);
            if (nx == null) return -1;
            node = nx;
        }
        return node;
    }

    public Integer[] solve(String[][] ops) {
        newNode();
        Integer[] out = new Integer[ops.length];
        for (int k = 0; k < ops.length; k++) {
            String op = ops[k][0], w = ops[k][1];
            if (op.equals("insert")) {
                int node = 0;
                for (char c : w.toCharArray()) {
                    Integer nx = kids.get(node).get(c);
                    if (nx == null) { nx = newNode(); kids.get(node).put(c, nx); }
                    node = nx;
                    pass.set(node, pass.get(node) + 1);
                }
                end.set(node, end.get(node) + 1);
                out[k] = null;
            } else if (op.equals("erase")) {
                int node = 0;
                for (char c : w.toCharArray()) { node = kids.get(node).get(c); pass.set(node, pass.get(node) - 1); }
                end.set(node, end.get(node) - 1);
                out[k] = null;
            } else {
                int node = find(w);
                out[k] = node == -1 ? 0 : (op.equals("countWordsEqualTo") ? end.get(node) : pass.get(node));
            }
        }
        return out;
    }
}
