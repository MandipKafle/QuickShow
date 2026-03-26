export const redirectToPayment = ({ provider, url, fields }) => {
  if (provider === "esewa" && url && fields) {
    const form = document.createElement("form");
    form.method = "POST";
    form.action = url;

    Object.entries(fields).forEach(([key, value]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = key;
      input.value = value;
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();
    return;
  }

  if (url) {
    window.location.href = url;
  }
};
