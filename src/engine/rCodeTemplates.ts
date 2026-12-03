export const R_CODE_FASE2 = `# ==============================================================================
# FASE 2: ENTENDIMIENTO DE LOS DATOS (Referencia: 03KPI's - Descriptivados.R)
# ==============================================================================
# Nota académica: La aplicación web calcula estos indicadores en TypeScript.
# Este código R es su equivalente académico reproducible.

library(readr)
library(psych)

# Lectura de la base unificada (separador ';' y codificación Latin-1 / Windows-1252)
bd_naru <- read.csv2("BD_Unificada.csv", fileEncoding = "Windows-1252", stringsAsFactors = FALSE)

# Dimensiones, primeros 5 registros y estructura
dim(bd_naru)
head(bd_naru, 5)
str(bd_naru)

# Separar variables numéricas y categóricas (factores)
bd_naru$Tipo.registro <- as.factor(bd_naru$Tipo.registro)
bd_naru$Producto.normalizado <- as.factor(bd_naru$Producto.normalizado)
bd_naru$Estado.original <- as.factor(bd_naru$Estado.original)

numericas <- sapply(bd_naru, is.numeric)
df_num <- bd_naru[, numericas]

factores <- sapply(bd_naru, is.factor)
df_fact <- bd_naru[, factores]

# Función del profesor para Coeficiente de Variación (CV%)
CV <- function(var) { (sd(var, na.rm = TRUE) / mean(var, na.rm = TRUE)) * 100 }
cvs <- apply(df_num, 2, CV)
numdescriptive <- cbind(describe(df_num), cvs)
numdescriptive

# Tablas de frecuencia y proporciones
tabla_prod <- table(bd_naru$Producto.normalizado)
prop.table(tabla_prod)
barplot(tabla_prod, main = "Registros por Producto", ylab = "Frecuencia", las = 2, cex.names = 0.7)

# Histograma y Boxplot de Facturación bruta USD
hist(bd_naru$Facturacion.bruta.USD, main = "Distribución Facturación Bruta USD", xlab = "USD")
boxplot(bd_naru$Facturacion.bruta.USD, main = "Boxplot Facturación Bruta USD")`;

export const R_CODE_FASE3 = `# ==============================================================================
# FASE 3: PREPARACIÓN DE LOS DATOS (Referencia: 03KPI's - Descriptivados.R)
# ==============================================================================

# 1. Verificación de duplicados por ID único
sum(duplicated(bd_naru$ID.unico))

# 2. Separación de entidades (subset) para evitar doble conteo
ventas_hotmart <- subset(bd_naru, Tipo.registro == "Venta Hotmart")
campanas_meta  <- subset(bd_naru, Tipo.registro == "Campaña Meta")
costos_oper    <- subset(bd_naru, Tipo.registro == "Costo operativo")

# 3. Filtro de estado válido ("Completo")
ventas_completas <- subset(ventas_hotmart, Estado.original == "Completo")

# 4. Revisión de cuantiles para valores atípicos (sin eliminación automática)
quantile(ventas_completas$Facturacion.bruta.USD, c(.05, .25, .50, .75, .95), na.rm = TRUE)

# 5. Clasificación de estrategia y agrupación (ifelse)
ventas_completas$Estrategia <- ifelse(
  grepl("Airfryer", ventas_completas$Producto.normalizado, ignore.case = TRUE),
  "Evergreen", "Lanzamiento"
)
ventas_completas$Estrategia <- as.factor(ventas_completas$Estrategia)

# 6. Construcción de KPIs por grupo (Nivel 2)
ingreso_lanz <- sum(subset(ventas_completas, Estrategia == "Lanzamiento")$Facturacion.bruta.USD, na.rm = TRUE)
inv_lanz     <- sum(subset(campanas_meta, grepl("abril", Hoja.origen, ignore.case = TRUE))$Inversion.Meta.USD, na.rm = TRUE)
roas_lanz    <- ifelse(inv_lanz > 0, ingreso_lanz / inv_lanz, NA)`;

export const R_CODE_FASE4 = `# ==============================================================================
# FASE 4: MODELADO — ANÁLISIS DESCRIPTIVO, REGRESIÓN LINEAL Y ÁRBOL RPART
# ==============================================================================
# Nota metodológica: El script de clase (03KPI's - Descriptivados.R) cubre el
# Modelo 1 (estadística descriptiva y correlación). Los modelos lm() y rpart()
# proceden del diseño académico del documento CRISP-DM.

# --- MODELO 1: Análisis descriptivo y correlación ---
summary(ventas_completas$Facturacion.bruta.USD)
describe(ventas_completas$Facturacion.bruta.USD)
cor(ventas_completas$Venta.al.cliente.USD, ventas_completas$Facturacion.bruta.USD, use = "complete.obs")
boxplot(Facturacion.bruta.USD ~ Estrategia, data = ventas_completas, main = "Facturación por Estrategia")

# --- MODELO 2: Regresión lineal simple (lm) sobre 6 campañas de compra ---
# Variable dependiente: Retorno_estimado = (Compras_Meta * Ticket_Producto) / Inversion_Meta
campanas_compra <- subset(campanas_meta, !is.na(Resultados.compra.Meta) & Resultados.compra.Meta > 0)
campanas_compra$Estrategia <- ifelse(grepl("Airfryer", campanas_compra$Producto.normalizado), "Evergreen", "Lanzamiento")

modelo_lm_estrategia <- lm(Retorno_estimado ~ Estrategia, data = campanas_compra)
summary(modelo_lm_estrategia)

modelo_lm_inversion <- lm(Retorno_estimado ~ Inversion.Meta.USD, data = campanas_compra)
summary(modelo_lm_inversion)

# --- MODELO 3: Árbol de decisión de regresión (rpart, profundidad = 1) ---
library(rpart)
modelo_arbol <- rpart(
  Retorno_estimado ~ Estrategia + Temperatura_audiencia + Inversion.Meta.USD,
  data = campanas_compra,
  method = "anova",
  control = rpart.control(maxdepth = 1, minsplit = 2)
)
print(modelo_arbol)
summary(modelo_arbol)`;

export const FULL_EQUIVALENT_R_SCRIPT = `${R_CODE_FASE2}\n\n${R_CODE_FASE3}\n\n${R_CODE_FASE4}\n`;
