import java.util.*;

class Solution {
    public Integer[] solve(Integer[] tree, int p, int q) {
        Map<Integer, List<Integer>> kids = new HashMap<>();
        Map<Integer, Integer> parent = new HashMap<>();
        parent.put(tree[0], null);
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        queue.add(tree[0]);
        int i = 2;
        while (!queue.isEmpty()) {
            int x = queue.poll();
            kids.put(x, new ArrayList<>());
            while (i < tree.length && tree[i] != null) {
                kids.get(x).add(tree[i]);
                parent.put(tree[i], x);
                queue.add(tree[i]);
                i++;
            }
            i++;
        }
        int root = tree[0];
        boolean under = false;
        Integer up = q;
        while (up != null && !under) {
            under = up == p;
            up = parent.get(up);
        }
        Integer pp = parent.get(p);
        boolean ppIsQ = pp != null && pp == q;
        if (!ppIsQ && under) {
            int qp = parent.get(q);
            kids.get(qp).remove(Integer.valueOf(q));
            if (pp == null) root = q;
            else {
                List<Integer> l = kids.get(pp);
                l.set(l.indexOf(p), q);
            }
            kids.get(q).add(p);
        } else if (!ppIsQ) {
            kids.get(pp).remove(Integer.valueOf(p));
            kids.get(q).add(p);
        }
        List<Integer> out = new ArrayList<>();
        out.add(root);
        out.add(null);
        queue.add(root);
        while (!queue.isEmpty()) {
            int x = queue.poll();
            for (int c : kids.get(x)) {
                out.add(c);
                queue.add(c);
            }
            out.add(null);
        }
        while (out.get(out.size() - 1) == null) out.remove(out.size() - 1);
        return out.toArray(new Integer[0]);
    }
}
