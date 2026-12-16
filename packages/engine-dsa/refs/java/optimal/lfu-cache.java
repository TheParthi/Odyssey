import java.util.*;

class FEntry {
    int key, value, cnt = 1;
    FEntry(int key, int value) { this.key = key; this.value = value; }
}

class Solution {
    private final Map<Integer, FEntry> nodes = new HashMap<>();
    private final Map<Integer, LinkedHashMap<Integer, FEntry>> buckets = new HashMap<>();
    private int minFreq = 0;

    private void touch(FEntry node) {
        LinkedHashMap<Integer, FEntry> old = buckets.get(node.cnt);
        old.remove(node.key);
        if (old.isEmpty()) {
            buckets.remove(node.cnt);
            if (minFreq == node.cnt) minFreq++;
        }
        node.cnt++;
        buckets.computeIfAbsent(node.cnt, c -> new LinkedHashMap<>()).put(node.key, node);
    }

    public Integer[] solve(int cap, Op[] ops) {
        Integer[] out = new Integer[ops.length];
        for (int i = 0; i < ops.length; i++) {
            Op op = ops[i];
            FEntry node = nodes.get(op.key);
            if (op.name.equals("get")) {
                if (node == null) { out[i] = -1; continue; }
                touch(node);
                out[i] = node.value;
            } else {
                if (node != null) {
                    node.value = op.value;
                    touch(node);
                } else {
                    if (nodes.size() == cap) {
                        LinkedHashMap<Integer, FEntry> low = buckets.get(minFreq);
                        int oldest = low.keySet().iterator().next();
                        low.remove(oldest);
                        if (low.isEmpty()) buckets.remove(minFreq);
                        nodes.remove(oldest);
                    }
                    FEntry fresh = new FEntry(op.key, op.value);
                    nodes.put(op.key, fresh);
                    buckets.computeIfAbsent(1, c -> new LinkedHashMap<>()).put(op.key, fresh);
                    minFreq = 1;
                }
                out[i] = null;
            }
        }
        return out;
    }
}
